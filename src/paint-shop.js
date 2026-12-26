// The paint shop: the hangar's Paint tab, "Your own". Two body colours, a trim, a pattern, a finish, the number, a badge
// and coloured edges, in three slots, for the aircraft in the showroom. What a design is and how it is saved: paint-own.js.
//
// A whole colour sheet takes a phone the better part of a second. Here every tap changes it, so it is painted in two
// parts (LivePaint): the wear, seams and small print once on a clear canvas, a few thousandths of a second a frame,
// and then for every tap only the colours under it and the marks over it, in one go.
import * as THREE from 'three';
import { SHEET, paintJet, finishSkin, runSteps } from './jet-paint.js';
import { PATTERNS, EDGES, BADGES, drawBadge } from './paint-patterns.js';
import { TINS, FINISHES, SLOTS, design, keep, schemeOf } from './paint-own.js';

const soon = f => (globalThis.requestAnimationFrame ?? (g => setTimeout(g, 16)))(f);

export class LivePaint {
  constructor(jet) { this.jet = jet; this.tex = null; this.wear = null; this.job = null; this.want = null; this.key = ''; this.id = null; }
  // what the wear sheet depends on: the aircraft, and whether its lettering is light on dark or the other way about
  static keyOf(id, s) { return [id, s.line, s.light, s.dark, s.darker, s.marks.stencil, s.marks.stencilUnder].join(); }
  canvas() { const c = document.createElement('canvas'); c.width = c.height = SHEET; return c; }
  show(scheme) {
    const jet = this.jet, id = jet.model.id;
    // (an aircraft whose own roughness and seams are still being painted: let that finish first)
    if (jet.job?.fresh.includes(jet.job.look.orm)) { this.want = scheme; this.wait(); return; }
    this.want = null; jet._dropJob();
    if (this.id !== id) { this.id = id; this.free(this.wear); this.wear = null; this.key = ''; this.job = null; }
    const key = LivePaint.keyOf(id, scheme);
    if (this.key !== key && this.job?.key !== key) {
      const c = this.canvas(), job = { key, c, steps: [], i: 0 };
      this.free(this.job?.c);
      paintJet(jet.renderer, { ...scheme, layer: 'wear' }, c, jet.outlines, null, job.steps);
      this.job = job; this.wait();
    }
    if (!this.tex) {
      this.tex = new THREE.CanvasTexture(this.canvas()); this.tex.flipY = false; this.tex.anisotropy = jet.paint.map.anisotropy; this.tex.colorSpace = THREE.SRGBColorSpace;
      const old = jet.skin.map;      // the sheet it wore makes room for this one: no more is held on the graphics card than before
      for (const [k, t] of jet.coats) if (t === old) { jet.coats.delete(k); this.gone = t; }
    }
    this.scheme = scheme; jet.scheme = scheme; jet.paintId = scheme.id;
    finishSkin(jet.skin, scheme, jet.model?.paint); jet.mats?.dark?.userData.tone?.value.set(scheme.base).multiplyScalar(0.62);
    this.lay();
    if (this.gone) { this.gone.dispose(); this.gone = null; }
  }
  // the colours, the wear over them (once it is ready), the marks on top
  lay() {
    const jet = this.jet;
    paintJet(jet.renderer, { ...this.scheme, layer: 'coat', wear: this.wear }, this.tex.image, jet.outlines);
    this.tex.needsUpdate = true; jet.skin.map = this.tex; jet.wornBy = this.id;
  }
  wait() { if (!this.waiting) { this.waiting = true; soon(() => { this.waiting = false; this.tick(); }); } }
  tick(ms = 6) {
    if (this.jet.job) { this.wait(); return; }      // (one painter at a time)
    if (this.want) this.show(this.want);
    if (!this.job) return;
    if (!runSteps(this.job, ms)) { this.wait(); return; }
    this.free(this.wear); this.wear = this.job.c; this.key = this.job.key; this.job = null;
    if (this.tex && this.scheme) this.lay();
  }
  free(c) { if (c) c.width = c.height = 0; }
  // The shop shuts: the sheet stays on as one of the aircraft's own, and the canvases go back.
  end() {
    const jet = this.jet, tex = this.tex, ready = !!this.wear && !this.job;
    if (tex) {
      jet._send(tex);
      const key = ready ? `${this.id}|${this.scheme.code}` : `${this.id}|flat`, was = jet.coats.get(key);
      if (was && was !== tex) was.dispose();
      jet.coats.delete(key); jet.coats.set(key, tex);
      for (const [k, t] of jet.coats) { if (jet.coats.size <= 2) break; if (k !== key) { jet.coats.delete(k); t.dispose(); } }
      if (!ready && jet.model.id === this.id) { jet.paintId = null; jet.setPaint(this.scheme); }      // (shut before the wear was dry: painted the usual way)
    } else if (this.want) jet.setPaint(this.want);
    this.free(this.wear); this.free(this.job?.c);
    this.tex = this.wear = this.job = this.want = this.scheme = null; this.key = ''; this.id = null;
  }
}

// ---- the panel
const PARTS = [['main', 'Main'], ['second', 'Second'], ['trim', 'Trim'], ['pattern', 'Pattern'], ['finish', 'Finish'], ['number', 'Number'], ['badge', 'Badge'], ['edge', 'Edges']];
const NAMES = {
  pattern: ['Plain', 'Two-tone', 'Splinter', 'Stripes', 'Soft waves', 'Digital', 'Bare metal'],
  finish: FINISHES.map(f => f.name), edge: ['None', 'Wing tips', 'Tail edge', 'Both'],
  badge: ['No badge', 'Rings', 'Flame', 'Bolt', 'Peaks', 'Wave', 'Wolf', 'Kestrel', 'Lantern', 'Anchor', 'Crown', 'Spear', 'Comet', 'Stag', 'Ram', 'Owl', 'Compass', 'Hornet', 'Orca'],
};
const SAY = {
  main: 'The colour above.', second: 'The other colour: the pattern, or the underside when it is plain.', trim: 'The number, the badge, thin lines and coloured edges.',
  pattern: 'How the two colours lie.', finish: 'How the light sits on it.', number: 'On the fin and the wing.', badge: 'On the fin and the wing.', edge: 'Where the trim colour goes.',
};
// pairs that look well together, for "Mix": main, second, trim
const PAIRS = [[3, 2, 19], [12, 14, 5], [8, 6, 0], [4, 5, 19], [2, 1, 9], [15, 16, 12], [17, 12, 5], [0, 9, 20], [9, 0, 18], [7, 6, 5], [5, 4, 23], [10, 1, 18], [11, 17, 1], [1, 20, 5], [13, 12, 21], [21, 0, 23], [2, 3, 5], [6, 2, 9]];

const CSS = `
.ps{gap:6px}
.ps-top,.ps-parts,.ps-picks{display:grid;gap:4px}
.ps-top{grid-template-columns:repeat(3,44px) 1fr 1fr;flex:none}
.ps-parts{grid-template-columns:repeat(4,1fr);flex:none}
.ps-picks{grid-template-columns:repeat(6,1fr);gap:4px 3px;align-content:start}
.ps button{min-width:0;height:44px;padding:0 2px;border-radius:10px;border:1.5px solid var(--line);background:var(--glass);font-size:11px;font-weight:600;letter-spacing:.03em}
.ps button[aria-pressed="true"]{border-color:var(--amber);box-shadow:0 0 0 2px rgba(255,180,94,.45)}
.ps-parts button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.ps-parts i{font-style:normal;font-size:9px;font-weight:400;letter-spacing:.02em;color:var(--ink-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ps-parts i[data-col]{width:34px;height:9px;border-radius:3px;border:1px solid rgba(246,236,218,.3)}
.ps-picks[data-part="main"] button,.ps-picks[data-part="second"] button,.ps-picks[data-part="trim"] button{border-color:rgba(246,236,218,.2);background:var(--c)}
.ps-picks[data-part="pattern"]{grid-template-columns:repeat(3,1fr)}
.ps-picks[data-part="finish"],.ps-picks[data-part="edge"]{grid-template-columns:repeat(2,1fr)}
.ps-picks[data-part="number"]{grid-template-columns:1fr 1fr 1.4fr 1fr 1fr}
.ps-picks output{display:flex;align-items:center;justify-content:center;font-family:var(--display);font-weight:400;font-size:32px;letter-spacing:.06em;font-variant-numeric:tabular-nums}
.ps-picks canvas{width:28px;height:28px;display:block;margin:auto;pointer-events:none}
.ps .hg-about{flex:none}
/* (a phone on its side has room for all the colours or for the words under them, not both) */
@media (max-height:420px){.ps-picks[data-part="main"]+.hg-about,.ps-picks[data-part="second"]+.hg-about,.ps-picks[data-part="trim"]+.hg-about{display:none}}
#hangar .hg-swatches{grid-template-columns:repeat(6,1fr);gap:6px 4px}
.hg-swatches button[data-own]{font-size:10px;font-weight:700;letter-spacing:.04em;text-shadow:0 0 3px #0a0f16,0 0 5px #0a0f16,0 1px 2px #0a0f16}
`;

// host: { game, sheet (the panel), before (what the shop's page goes in front of), jet() (the aircraft on show), use(id) (this paint is chosen),
//         changed(), shut() }
export function makeShop(host) {
  let el = null, live = null, slot = 0, part = 'main', d = design(0, ''), isOpen = false, ui = null;
  const button = (box, text, fn, data = {}) => { const b = document.createElement('button'); b.type = 'button'; if (text) b.textContent = text; for (const k in data) b.dataset[k] = data[k]; b.addEventListener('click', fn); box.appendChild(b); return b; };
  const box = cls => { const b = document.createElement('div'); b.className = cls; el.appendChild(b); return b; };
  if (globalThis.document?.head?.appendChild) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  function build() {
    el = document.createElement('div'); el.className = 'hg-body ps'; el.id = 'hg-shop'; el.hidden = true;
    const top = box('ps-top'), parts = box('ps-parts'), picks = box('ps-picks'), words = document.createElement('p');
    words.className = 'hg-about'; words.setAttribute('aria-live', 'polite'); el.appendChild(words);
    ui = { picks, words, slots: [], parts: [], made: '' };
    for (let i = 0; i < SLOTS; i++) { const b = button(top, String(i + 1), () => pick(i), { slot: i }); b.setAttribute('aria-label', `Design ${i + 1}`); ui.slots.push(b); }
    button(top, 'Mix', mixUp).setAttribute('aria-label', 'Mix a design for me');
    ui.done = button(top, 'Done', close, { back: '' });
    for (const [id, name] of PARTS) { const b = button(parts, '', () => { part = id; paint(false); }, { part: id }); b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = name; ui.parts.push(b); }
    host.sheet.insertBefore(el, host.before);
  }
  const colour = k => k === 'main' || k === 'second' || k === 'trim';
  const worth = k => (k === 'number' ? String(d.number).padStart(2, '0') : colour(k) ? TINS[d[k]].name : NAMES[k][d[k]]);
  function choices() {
    if (ui.made === part) return;
    ui.made = part; ui.picks.dataset.part = part; ui.picks.textContent = '';
    if (part === 'number') {
      const turn = n => () => set('number', (d.number + n + 100) % 100);
      for (const n of [-10, -1]) button(ui.picks, `\u2212${-n}`, turn(n));
      ui.out = document.createElement('output'); ui.picks.appendChild(ui.out);
      for (const n of [1, 10]) button(ui.picks, `+${n}`, turn(n));
      return;
    }
    const n = colour(part) ? TINS.length : NAMES[part].length;
    for (let i = 0; i < n; i++) {
      const b = button(ui.picks, colour(part) || part === 'badge' ? '' : NAMES[part][i], () => set(part, i), { pick: i });
      if (colour(part)) { b.style.setProperty('--c', TINS[i].col); b.setAttribute('aria-label', TINS[i].name); }
      else if (part === 'badge') {
        b.setAttribute('aria-label', NAMES.badge[i]);
        if (!i) { b.textContent = 'None'; continue; }
        const c = document.createElement('canvas'); c.width = c.height = 84; drawBadge(c.getContext('2d'), BADGES[i], 42, 42, 38, '#f6ecda'); b.appendChild(c);
      }
    }
  }
  const mark = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
  function paint(newLook = true) {
    choices();
    ui.slots.forEach((b, i) => mark(b, 'aria-pressed', String(i === slot)));
    ui.parts.forEach((b, i) => { const k = PARTS[i][0], v = b.lastChild; mark(b, 'aria-pressed', String(k === part));
      if (colour(k)) { mark(v, 'data-col', ''); v.style.background = TINS[d[k]].col; } else if (v.textContent !== worth(k)) v.textContent = worth(k);
      mark(b, 'aria-label', `${PARTS[i][1]}: ${worth(k)}`); });
    if (part === 'number') ui.out.textContent = worth('number'); else [...ui.picks.children].forEach((b, i) => mark(b, 'aria-pressed', String(i === d[part])));
    ui.words.textContent = part === 'number' ? SAY.number : `${worth(part)}. ${SAY[part]}`;
    if (newLook) live?.show(schemeOf(d, slot));
  }
  function set(k, v) { if (d[k] === v) return; d = { ...d, [k]: v }; save(); paint(); }
  function save() { keep(slot, host.jet(), d); host.use('own' + (slot + 1)); }
  function pick(i) { slot = i; d = design(i, host.jet()); save(); paint(); }
  // a design out of the hat: colours known to go together, everything else by dice (the finish suits the pattern)
  function mixUp() {
    const any = n => Math.floor(Math.random() * n), [main, second, trim] = PAIRS[any(PAIRS.length)], pattern = any(PATTERNS.length);
    d = { main, second, trim, pattern, finish: pattern === 6 ? 3 : any(3), number: any(100), badge: 1 + any(BADGES.length - 1), edge: any(EDGES.length) };
    save(); paint();
  }
  // everything else in the panel makes room while the shop is open (the hangar's layout() calls this last)
  function cover() { if (!isOpen) return; for (const e of host.sheet.children) if (e !== el && !e.hidden) e.hidden = true; el.hidden = false; }
  function open(at = 0) {
    if (isOpen || !host.jet()) return;
    if (!el) build();
    isOpen = true; slot = Math.max(0, Math.min(SLOTS - 1, at)); part = 'main'; d = design(slot, host.jet());
    if (host.game.jet?._send) live = new LivePaint(host.game.jet);
    save(); cover(); paint();
    ui.parts[0].focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; el.hidden = true;
    live?.end(); live = null;
    host.shut();
  }
  return { open, close, cover, get isOpen() { return isOpen; }, get slot() { return slot; }, get live() { return live; }, set, pick };
}
