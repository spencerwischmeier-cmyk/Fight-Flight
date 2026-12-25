// The setting "Display size": Normal, or Large for a small phone (figures, weapon list, radio and every word on the flat
// display a fifth larger). `game.hud.size` is 1 or 1.2; `game.hud.setSize('normal' | 'large')` sets and keeps it. The page's
// own words follow the class `big-hud` (index.html, the .hud styles); the canvas's words are made larger where the font is
// set, so no part that writes on the display needs to know. The head-up glass keeps its size: it is fitted to its plate.
export const LARGE = 1.2;

const made = new Map();          // each font asked for, and the same one larger (a dozen in all)
export function larger(font) {
  let s = made.get(font);
  if (!s) { if (made.size > 60) made.clear(); made.set(font, s = String(font).replace(/(\d+(?:\.\d+)?)px/, (m, n) => `${Math.round(n * LARGE * 2) / 2}px`)); }
  return s;
}

export function installSize(game) {
  const { hud, store } = game;
  if (!hud) return;
  const g = hud.g, D = typeof document === 'undefined' ? null : document, buttons = [...(D?.querySelectorAll?.('[data-size]') ?? [])];
  let real = null;          // (the canvas's own way of setting a font, found when it is first wanted)
  for (let p = g; p && !real; p = Object.getPrototypeOf(p)) { const d = Object.getOwnPropertyDescriptor(p, 'font'); if (d?.set) real = d; }
  hud.size = 1;
  hud.setSize = (name, keep = true) => {
    const big = name === 'large';
    hud.size = big && real ? LARGE : 1;
    if (real) {
      if (big) Object.defineProperty(g, 'font', { configurable: true, get() { return real.get.call(g); }, set(f) { real.set.call(g, hud.halo || f === hud._font ? f : larger(f)); } });
      else delete g.font;          // (as it was: Normal costs nothing)
    }
    D?.body?.classList?.toggle?.('big-hud', big);
    for (const b of buttons) b.setAttribute('aria-pressed', String((b.dataset.size === 'large') === big));
    if (keep) store?.set?.('hud-size', big ? 'large' : 'normal');
    return hud.size;
  };
  for (const b of buttons) b.addEventListener('click', () => hud.setSize(b.dataset.size));
  hud.setSize(store?.get?.('hud-size', 'normal'), false);
}
