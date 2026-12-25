// Where the page's own words lie over the picture (the readouts, the goal, the radio, the buttons at the top), so that what is
// drawn on the flat display gives way to them: a mark slides along until it is clear, a far jet's box goes faint, a word is
// left out (src/hud.js: give, faint, room). The page is not asked every frame, which would make a phone lay it out again each
// time: the browser tells us when one of them changes size, and one of them is looked at afresh once a second.
const WHO = ['#hud .readouts', '#stat', '#objective', '#radio', '.tools', '#school .card', '#school button', '#takeoff div', '#land-go', '#toast'];
const PAD = 3;          // a little air round each

export function installPlates(hud) {
  const D = typeof document === 'undefined' ? null : document;
  if (!D?.querySelector || typeof ResizeObserver !== 'function') return null;
  const seen = WHO.map(sel => ({ sel, el: null, r: null }));
  const measure = p => {
    const b = p.el?.isConnected ? p.el.getBoundingClientRect() : null;
    if (!b || b.width < 4 || b.height < 4) { p.r = null; return; }
    (p.r ??= [0, 0, 0, 0]); p.r[0] = b.left - PAD; p.r[1] = b.top - PAD; p.r[2] = b.right + PAD; p.r[3] = b.bottom + PAD;
  };
  const list = () => { hud.plates.length = 0; for (const p of seen) if (p.r) hud.plates.push(p.r); };
  const watch = new ResizeObserver(all => { for (const e of all) { const p = seen.find(s => s.el === e.target); if (p) measure(p); } list(); });
  let at = -1, i = 0, w = 0, h = 0;
  return {
    seen,
    // called with each frame the display draws
    look(now) {
      const turned = w !== hud.w || h !== hud.h;
      if (!turned && now >= at && now - at < 1) return;
      at = now; w = hud.w; h = hud.h;
      for (const p of seen) {
        if (p.el?.isConnected) continue;
        const el = D.querySelector(p.sel);
        if (p.el) watch.unobserve(p.el);
        p.el = el; p.r = null;
        if (!el) continue;
        // (a notice is there only while it fades in and out again: that animation says when)
        if (p.sel === '#toast') { p.brief = true; el.addEventListener('animationstart', () => { measure(p); list(); }); el.addEventListener('animationend', () => { p.r = null; list(); }); }
        else watch.observe(el);
      }
      i = (i + 1) % seen.length;
      for (let k = 0; k < seen.length; k++) if ((turned || k === i) && !seen[k].brief) measure(seen[k]);
      list();
    },
  };
}
