// What flight school shows (src/school.js decides): a card at the top with what to do now, the control itself lit up
// on the screen (or its symbol or key on the card), the question "Learn to fly?" and the last page. Everything here is
// made the first time it is wanted and written only when it changes.
// What the card asks for, by what the player is holding: [what glows on the screen, symbols on the card, words].
export const CUES = {
  hello: { touch: ['', '', 'One thing at a time'], pad: ['', '', 'One thing at a time'], keys: ['', '', 'One thing at a time'] },
  turn: { touch: ['steer lean', '', 'Lean over, then pull back'], pad: ['', 'ls', 'Lean over, then pull back'], keys: ['', 'A D S', 'Lean over, then pull back'] },
  loop: { touch: ['steer pull', '', 'Pull right back and hold'], pad: ['', 'lsback', 'Pull right back and hold'], keys: ['', 'S', 'Pull back and hold'] },
  boost: { touch: ['boost', '', 'Hold Boost'], pad: ['', 'r2', 'Hold it down'], keys: ['', 'Shift', 'Hold it down'] },
  brake: { touch: ['brake', '', 'Hold Brake'], pad: ['', 'l2', 'Hold it down'], keys: ['', 'Space', 'Hold it down'] },
  slow: { touch: ['brake', '', 'Brake to under 400'], pad: ['', 'l2', 'Brake to under 400'], keys: ['', 'Space', 'Brake to under 400'] },
  snap: { touch: ['brake', '', 'Keep Brake, stick hard over'], pad: ['', 'l2 r2 ls', 'Keep L2, add R2, full stick'], keys: ['', 'Shift Space D', 'Keep Space, add Shift, turn'] },
  snapback: { touch: ['brake', '', 'Keep Brake, pull right back'], pad: ['', 'l2 r2 lsback', 'Keep L2, add R2, pull back'], keys: ['', 'Shift Space S', 'Keep Space, add Shift, pull'] },
  look: { touch: ['', 'drag', 'Drag on the right side'], pad: ['', 'rs', 'Look left, right and up'], keys: ['', 'C', 'Change the view'] },
  gun: { touch: ['steer lean', '', 'Get close, nose on its ring'], pad: ['', 'ls', 'Get close, nose on its ring'], keys: ['', 'A D S W', 'Get close, nose on its ring'] },
  hold: { touch: ['steer lean', '', 'Keep it in front of you'], pad: ['', 'ls', 'Keep it in front of you'], keys: ['', 'A D S W', 'Keep it in front of you'] },
  fire: { touch: ['missile', '', 'LOCK: fire'], pad: ['', 'circle', 'LOCK: fire'], keys: ['', 'F', 'LOCK: fire'] },
  fly: { touch: ['', '', 'On its way. Watch it go'], pad: ['', '', 'On its way. Watch it go'], keys: ['', '', 'On its way. Watch it go'] },
  wait: { touch: ['', '', 'Wait for MISSILE'], pad: ['', '', 'Wait for MISSILE'], keys: ['', '', 'Wait for MISSILE'] },
  dodge: { touch: ['flare', '', 'Turn hard, or press Flare'], pad: ['', 'ls square', 'Turn hard, or a flare'], keys: ['', 'X', 'Turn hard, or a flare'] },
  map: { touch: ['radar-map', '', 'Tap the round radar'], pad: ['', 'down', 'Hold it down'], keys: ['', 'M', 'Hold it down'] },
  choose: { touch: ['special', '', 'Switch weapon'], pad: ['', 'right', 'Switch weapon'], keys: ['', 'R', 'Switch weapon'] },
  wing: { touch: ['order', '', 'Press Wing: Attack'], pad: ['', 'touchpad', 'Attack my target'], keys: ['', 'B', 'Attack my target'] },
  done: { touch: ['', 'tick', 'You can fly'], pad: ['', 'tick', 'You can fly'], keys: ['', 'tick', 'You can fly'] },
  good: { touch: ['', 'tick', 'Good'], pad: ['', 'tick', 'Good'], keys: ['', 'tick', 'Good'] },
};

const CSS = `
#school{position:fixed;z-index:1;top:var(--gt);left:calc(var(--gl) + 178px);right:calc(var(--gr) + 160px);display:flex;justify-content:center;gap:8px;pointer-events:none}
#school .card{position:relative;box-sizing:border-box;min-width:0;height:44px;padding:0 13px;display:flex;align-items:center;gap:10px;border-radius:12px;background:rgba(10,15,22,.74);border:1px solid var(--line);overflow:hidden}
#school .card::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--amber);transform:scaleX(var(--f,0));transform-origin:0 50%;transition:transform .15s linear}
#school small{display:block;font-size:9px;line-height:1.2;letter-spacing:.14em;text-transform:uppercase;color:var(--amber);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#school .card>div:last-child{min-width:0}
#school p{margin:0;font-size:13px;line-height:1.2;white-space:nowrap}
#school .keys{display:flex;gap:4px;flex:none}#school .keys:empty{display:none}
#school .keys svg{display:block;height:30px;width:auto;fill:none;stroke:var(--ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#school .keys svg text{fill:var(--ink);stroke:none;font:600 11px var(--body);text-anchor:middle}
#school .keys svg .hot{fill:var(--amber);stroke:var(--amber)}#school .keys svg .way{stroke:var(--amber)}
#school kbd{min-width:18px;height:26px;padding:0 6px;box-sizing:border-box;display:grid;place-items:center;border:1.5px solid var(--ink);border-bottom-width:3px;border-radius:6px;font:600 12px var(--body)}
#school button{flex:none;display:flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:rgba(10,15,22,.6);font-size:10px;letter-spacing:.1em;text-transform:uppercase;pointer-events:auto}
#school button svg{display:none;height:20px;width:20px;fill:none;stroke:var(--ink);stroke-width:2}#school button svg .hot{fill:var(--amber);stroke:var(--amber)}.pad #school button svg{display:block}#school button.sure{border-color:var(--amber);color:var(--amber)}
/* (the name of the jet, shown at every take-off, would lie over the first drone) */
.school #takeoff{display:none}
.film #school,body.photo #school,body.killcam #school,body:not(.flying) #school{display:none}
@media (max-width:760px) and (orientation:landscape){#school{left:calc(var(--gl) + 160px);right:calc(var(--gr) + 156px);gap:5px;justify-content:flex-end}#school .card{padding:0 9px;gap:7px}#school p{font-size:12px;white-space:normal;line-height:1.05}#school button{padding:0 8px;font-size:9px}}
@media (orientation:portrait){#school{left:var(--gl);right:auto;top:calc(var(--gt) + 152px)}}
/* (the heading gives the card its place: nobody steers by it here) */
.school .read:nth-child(3){display:none}
/* the control asked for, lit: a ring that breathes (opacity and size alone, which cost the phone nothing) */
.teach{position:relative}#radar-map.teach{position:fixed}.pads .teach{border-color:var(--amber);color:var(--ink);background:rgba(255,180,94,.34)}
.teach::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:3px solid var(--amber);pointer-events:none;animation:teach .7s ease-in-out infinite alternate}
@keyframes teach{0%{opacity:.35;transform:scale(1)}100%{opacity:1;transform:scale(1.1)}}
.flying .steer.teach{position:fixed;opacity:1;color:transparent;border-color:var(--amber)}
.steer.teach::before{content:"";position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,180,94,.5);border:1.5px solid var(--amber)}
.steer.lean::before{animation:lean 2.4s ease-in-out infinite}.steer.pull::before{animation:pull 1.8s ease-in-out infinite}
@keyframes lean{0%,12%{transform:none}35%,45%{transform:translate(28px,0)}65%,92%{transform:translate(24px,24px)}100%{transform:none}}
@keyframes pull{0%,15%{transform:none}45%,90%{transform:translateY(34px)}100%{transform:none}}
#school-ask{position:fixed;inset:0;z-index:21;display:grid;place-items:center;background:rgba(10,15,22,.55);padding:var(--gt) var(--gr) var(--gb) var(--gl)}
#school-ask .sheet{display:flex;width:min(430px,100%)}#school-ask p{margin:0;font-size:13.5px;line-height:1.4;color:rgba(246,236,218,.9)}
#school-ask .main{border-color:var(--amber);background:rgba(255,180,94,.2)}#school-ask .btns .wide{flex:1 1 150px;letter-spacing:.12em}
#help .learn{height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--amber);background:rgba(255,180,94,.16);font-size:11px;letter-spacing:.1em;text-transform:uppercase;margin-left:auto}
@media (max-width:520px){#help .learn{padding:0 10px;font-size:11px;letter-spacing:.04em}#help .top{gap:8px 10px}#help .top h2{letter-spacing:.06em;font-size:27px}}`;

// The pad's symbols, drawn: plain shapes and letters. (`way`: which way to push; `hot`: the arm of the D-pad to press)
const svg = (w, body) => `<svg viewBox="0 0 ${w} 30" aria-hidden="true">${body}</svg>`, ring = '<circle cx="15" cy="15" r="13"/>', key = t => svg(34, `<rect x="2" y="5" width="30" height="20" rx="7"/><text x="17" y="19">${t}</text>`);
const stick = (t, way, w = 42, y = 15) => svg(w, `<circle cx="${w / 2}" cy="${y}" r="11"/>${way}<text x="${w / 2}" y="${y + 4}">${t}</text>`);
const dpad = hot => svg(30, `<path d="M11 3h8v8h8v8h-8v8h-8v-8H3v-8h8z"/><path class="hot" d="${hot}"/>`);
export const SIGNS = {
  ls: stick('L', '<path class="way" d="M5 11l-3 4 3 4M37 11l3 4-3 4"/>'), rs: stick('R', '<path class="way" d="M5 11l-3 4 3 4M37 11l3 4-3 4"/>'),
  lsback: stick('L', '<path class="way" d="M11 25l4 4 4-4"/>', 30, 12),
  r2: key('R2'), l2: key('L2'), circle: svg(30, `${ring}<circle cx="15" cy="15" r="6"/>`), square: svg(30, `${ring}<rect x="9.5" y="9.5" width="11" height="11"/>`),
  right: dpad('M19 12h7v6h-7z'), down: dpad('M12 19h6v7h-6z'), touchpad: svg(44, '<rect x="2" y="5" width="40" height="20" rx="5"/><circle class="hot" cx="22" cy="15" r="3.5"/>'),
  left: dpad('M4 12h7v6H4z'), drag: svg(44, '<path class="way" d="M9 9l-6 6 6 6M35 9l6 6-6 6M4 15h36"/>'), tick: svg(30, '<path class="way" d="M6 16l6 6L24 8"/>'),
};
const sign = s => SIGNS[s] ?? `<kbd>${s}</kbd>`;
// What a cue looks like for whoever holds what: { glow: [ids], keys: html, words }
export function look(cue, holding) {
  const [glow, keys, words] = CUES[cue]?.[holding] ?? ['', '', ''];
  return { glow: glow ? glow.split(' ') : [], keys: keys ? keys.split(' ').map(sign).join('') : '', words };
}

export function installFace(game) {
  const D = typeof document !== 'undefined' ? document : null, $ = id => D?.getElementById(id);
  if (!D?.head?.append || !D.body?.insertAdjacentHTML) return { show() {}, hide() {}, open() {}, end() {}, offer() {}, sure() {} };          // (a stand-in page: nothing to show)
  let ui = null, shown = '', bar = -1, lit = null, last = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', pass = false;
  addEventListener('keydown', () => { last = 'keys'; }, { passive: true });
  addEventListener('touchstart', () => { last = 'touch'; }, { passive: true });
  const holding = () => (game.controls?.pad ? 'pad' : last);
  const el = (tag, cls, text) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let styled = false;
  const style = () => { if (!styled) { styled = true; D.head.append(el('style', '', CSS)); } };
  function make() {
    if (ui) return ui;
    style();
    const box = el('div'), card = el('div', 'card'), keys = el('div', 'keys'), text = el('div'), name = el('small'), words = el('p'), leave = el('button', '', 'Leave');
    box.id = 'school'; box.hidden = true; leave.setAttribute('aria-label', 'Leave flight school'); leave.innerHTML = `${SIGNS.left}<span>Leave</span>`;          // (the symbol shows while a controller is in use)
    text.append(name, words); card.append(keys, text); box.append(card, leave); card.setAttribute('role', 'status');
    ($('hud') ?? D.body.lastElementChild).after(box);
    leave.addEventListener('click', () => { game.sound?.click?.(); ui.leaving?.(); });
    return ui = { box, card, keys, name, words, leave, leaving: null };
  }
  function glow(ids) {
    if (lit) { lit.classList.remove('teach', 'lean', 'pull'); lit = null; }
    if (!ids.length) return;
    lit = ids[0] === 'steer' ? D.querySelector('.steer') : $(ids[0]);
    lit?.classList.add('teach', ...ids.slice(1));
  }
  // Put up what is asked for now (called every frame: it writes only when something is different).
  function show(cue, n, of, name, f) {
    const who = holding(), now = `${cue}|${who}|${n}`, u = make(), b = Math.round(Math.min(1, Math.max(0, f)) * 40) / 40;
    if (b !== bar) { bar = b; u.card.style.setProperty('--f', b); }
    if (now === shown || !cue) return;
    shown = now;
    const v = look(cue, who);
    u.box.hidden = false; D.body.classList.add('school'); u.keys.innerHTML = v.keys; u.words.textContent = v.words; u.name.textContent = n > 0 ? `${n} of ${of} · ${name}` : 'Flight school';
    glow(v.glow);
  }
  // The first press of the pad's button asks for a second.
  const sure = on => { const u = make(); u.leave.classList.toggle('sure', on); u.leave.lastElementChild.textContent = on ? 'Again: leave' : 'Leave'; };
  const hide = () => { if (ui) { ui.box.hidden = true; D.body.classList.remove('school'); } shown = ''; bar = -1; glow([]); };
  const open = leaving => { make().leaving = leaving; sure(false); if (D.body.classList.contains('clean')) game.controls?.on?.hud?.(); };          // (the readouts back, if they were put away)

  // A page with a few buttons: [words, what, main]. It goes away as one is pressed.
  function ask(title, text, buttons, then) {
    style(); $('school-ask')?.remove();
    const page = el('section'), sheet = el('div', 'sheet'), row = el('div', 'btns');
    page.id = 'school-ask'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', title);
    for (const [words, what, main] of buttons) {
      const b = el('button', main ? 'wide main' : 'wide', words); b.type = 'button';
      b.addEventListener('click', () => { game.sound?.click?.(); page.remove(); then(what); }); row.append(b);
    }
    sheet.append(el('h2', '', title), el('p', '', text), row); page.append(sheet); D.body.append(page);
    row.querySelector('.main')?.focus({ preventScroll: true });
  }
  const end = then => {
    const list = [['Main menu', 'title'], ['Free flight', 'free', true]], c = $('campaign');
    if (c && !c.hidden) { list[1].length = 2; list.push(['Campaign', 'campaign', true]); }
    ask('You can fly', 'That\'s all of it. You can fly this again from How to fly.', list, then);
  };

  // The question, in front of the first press of Free flight or Campaign; and the button in How to fly.
  function offer({ offered, begin, seen }) {
    addEventListener('click', e => {
      if (pass || offered()) return;
      const b = e.target?.closest?.('#fly,#campaign');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation(); seen();
      ask('New here?', 'Learn to fly in two minutes, one thing at a time, with Sundial on the radio. You can leave whenever you like.',
        [['Just fly', 'fly'], ['Learn to fly, 2 minutes', 'learn', true]], what => { if (what === 'learn') { begin(); return; } pass = true; b.click(); pass = false; });
    }, true);
    const top = D.querySelector('#help .top'), seg = top?.querySelector('.seg');
    if (!seg) return;
    style();
    const b = el('button', 'learn', 'Learn to fly'); b.type = 'button'; b.id = 'school-open';
    seg.before(b);
    b.addEventListener('click', () => { game.sound?.click?.(); $('help').hidden = true; seen(); begin(); });
    const fit = () => { b.hidden = !!game.started; };          // (from the pause menu there is a flight going on already)
    $('help-open')?.addEventListener('click', fit); $('help-open2')?.addEventListener('click', fit);
  }
  return { show, hide, open, end, offer, ask, look, sure };
}
